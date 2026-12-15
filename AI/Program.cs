using Applicant.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();

builder.Services.AddSingleton<LlmReasoningSupport>();
builder.Services.AddHttpClient<LlmClient>(c => c.Timeout = TimeSpan.FromMinutes(15));
builder.Services.AddScoped<CvParser>();
builder.Services.AddScoped<CandidateEvaluator>();
builder.Services.AddScoped<OfferAnalyser>();

var app = builder.Build();

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.MapHealthChecks("/health");
app.MapControllers();

app.Run();
