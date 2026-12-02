using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using User.Models;
using User.Models.Enums;
using User.Services;
using User.Workers;

namespace User.Tests;

public class CvParsingWorkerTests
{
    private readonly Mock<IFileStorage> _storage = new();
    private readonly Mock<ICvParserClient> _parser = new();

    public CvParsingWorkerTests()
    {
        _storage.Setup(s => s.OpenReadAsync(It.IsAny<string>()))
                .ReturnsAsync(() => new MemoryStream(TestData.PdfBytes));
    }

    private static CV Cv(int attempts = 0) => new()
    {
        Id = Guid.NewGuid(),
        FileName = "cv.pdf",
        StorageKey = "key.pdf",
        ParseStatus = CvParseStatus.Processing,
        ParseAttempts = attempts
    };

    private Task Parse(CV cv) =>
        CvParsingWorker.ParseAsync(cv, _storage.Object, _parser.Object, NullLogger.Instance, CancellationToken.None);

    [Fact]
    public async Task Parse_Success_CompletesCv()
    {
        var cv = Cv();
        _parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), "cv.pdf", It.IsAny<CancellationToken>()))
               .ReturnsAsync((new ParsedCvData { FullName = "Jan" }, "{}"));

        await Parse(cv);

        Assert.Equal(CvParseStatus.Completed, cv.ParseStatus);
        Assert.Equal("Jan", cv.ParsedData!.FullName);
        Assert.Null(cv.NextParseAttemptAt);
    }

    [Fact]
    public async Task Parse_AiServiceDown_IsRetriedLater()
    {
        var cv = Cv(attempts: 1);
        _parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
               .ThrowsAsync(new HttpRequestException("LM Studio is off"));

        var before = DateTime.UtcNow;
        await Parse(cv);

        Assert.Equal(CvParseStatus.Pending, cv.ParseStatus);
        Assert.Equal(2, cv.ParseAttempts);
        // 2nd failure → back-off doubles to 1 minute.
        Assert.InRange(cv.NextParseAttemptAt!.Value, before + TimeSpan.FromMinutes(1),
            DateTime.UtcNow + TimeSpan.FromMinutes(1));
    }

    [Theory]
    [InlineData(1, 30)]
    [InlineData(2, 60)]
    [InlineData(3, 120)]
    [InlineData(4, 240)]
    [InlineData(20, 1800)]
    public void GetRetryDelay_DoublesAfterEachFailure_UpToCap(int failedAttempts, int expectedSeconds) =>
        Assert.Equal(TimeSpan.FromSeconds(expectedSeconds), CvParsingWorker.GetRetryDelay(failedAttempts));

    [Fact]
    public async Task Parse_LastAttemptFails_MarksCvFailed()
    {
        var cv = Cv(attempts: CvParsingWorker.MaxAttempts - 1);
        _parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
               .ThrowsAsync(new HttpRequestException("down"));

        await Parse(cv);

        Assert.Equal(CvParseStatus.Failed, cv.ParseStatus);
        Assert.Contains("after 5 attempts", cv.ParseError);
    }

    [Fact]
    public async Task Parse_FileRejected_FailsImmediately()
    {
        var cv = Cv();
        _parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
               .ThrowsAsync(new CvRejectedException("no text"));

        await Parse(cv);

        Assert.Equal(CvParseStatus.Failed, cv.ParseStatus);
        Assert.Equal(0, cv.ParseAttempts);
    }

    [Fact]
    public async Task Parse_StoredFileMissing_FailsImmediately()
    {
        var cv = Cv();
        _storage.Setup(s => s.OpenReadAsync(It.IsAny<string>())).ReturnsAsync((Stream?)null);

        await Parse(cv);

        Assert.Equal(CvParseStatus.Failed, cv.ParseStatus);
        _parser.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task Parse_ServiceStopping_DoesNotCountAsFailedAttempt()
    {
        var cv = Cv(attempts: 1);
        using var cts = new CancellationTokenSource();
        _parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
               .Returns(async () => { await cts.CancelAsync(); throw new TaskCanceledException(); });

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            CvParsingWorker.ParseAsync(cv, _storage.Object, _parser.Object, NullLogger.Instance, cts.Token));

        Assert.Equal(1, cv.ParseAttempts);
        Assert.Null(cv.ParseError);
    }

    [Fact]
    public void RecoverAbandoned_CountsAttemptAndRetries()
    {
        var cv = Cv(attempts: 1);

        Assert.True(CvParsingWorker.RecoverAbandoned(cv, NullLogger.Instance));
        Assert.Equal(2, cv.ParseAttempts);
    }

    [Fact]
    public void RecoverAbandoned_LastAttempt_MarksCvFailed()
    {
        var cv = Cv(attempts: CvParsingWorker.MaxAttempts - 1);

        Assert.False(CvParsingWorker.RecoverAbandoned(cv, NullLogger.Instance));
        Assert.Equal(CvParseStatus.Failed, cv.ParseStatus);
        Assert.Contains("interrupted", cv.ParseError);
    }

    [Fact]
    public void RecoverAbandoned_DeletedCv_MarksCvFailed()
    {
        var cv = Cv();
        cv.DeletedAt = DateTime.UtcNow;

        Assert.False(CvParsingWorker.RecoverAbandoned(cv, NullLogger.Instance));
        Assert.Equal(CvParseStatus.Failed, cv.ParseStatus);
    }
}
