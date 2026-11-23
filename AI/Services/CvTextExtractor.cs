using System.IO.Compression;
using System.Text;
using System.Xml;
using UglyToad.PdfPig;
using UglyToad.PdfPig.DocumentLayoutAnalysis.PageSegmenter;
using UglyToad.PdfPig.DocumentLayoutAnalysis.ReadingOrderDetector;
using UglyToad.PdfPig.DocumentLayoutAnalysis.WordExtractor;

namespace Applicant.Services;

public class CvFormatException(string message, Exception? inner = null) : Exception(message, inner);

public static class CvTextExtractor
{
    public static readonly string[] SupportedExtensions = [".pdf", ".docx"];

    private const string WordNamespace = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

    public static string Extract(Stream content, string fileName)
    {
        var extension = Path.GetExtension(fileName).ToLowerInvariant();

        try
        {
            return extension switch
            {
                ".pdf" => ExtractPdf(content),
                ".docx" => ExtractDocx(content),
                _ => throw new CvFormatException("Only PDF and DOCX files are supported.")
            };
        }
        catch (CvFormatException)
        {
            throw;
        }
        catch (Exception ex)
        {
            throw new CvFormatException($"The {extension.TrimStart('.').ToUpperInvariant()} file could not be read.", ex);
        }
    }

    private static string ExtractPdf(Stream stream)
    {
        using var pdf = PdfDocument.Open(stream);
        var sb = new StringBuilder();

        foreach (var page in pdf.GetPages())
        {
            var words = NearestNeighbourWordExtractor.Instance.GetWords(page.Letters);
            var blocks = DocstrumBoundingBoxes.Instance.GetBlocks(words);
            var ordered = UnsupervisedReadingOrderDetector.Instance.Get(blocks);

            foreach (var block in ordered)
            {
                sb.AppendLine(block.Text);
                sb.AppendLine();
            }
        }

        return sb.ToString();
    }

    private static string ExtractDocx(Stream stream)
    {
        using var zip = new ZipArchive(stream, ZipArchiveMode.Read);
        var entry = zip.GetEntry("word/document.xml")
                    ?? throw new CvFormatException("The DOCX file has no document body.");

        using var xml = XmlReader.Create(entry.Open(), new XmlReaderSettings
        {
            DtdProcessing = DtdProcessing.Prohibit,
            XmlResolver = null
        });

        var sb = new StringBuilder();
        var hasNode = xml.Read();

        for (; hasNode; hasNode = xml.Read())
        {
            while (xml is { NodeType: XmlNodeType.Element, LocalName: "t", NamespaceURI: WordNamespace })
                sb.Append(xml.ReadElementContentAsString());

            if (xml.EOF)
                break;

            if (xml.NamespaceURI != WordNamespace)
                continue;

            if (xml.NodeType == XmlNodeType.Element)
            {
                switch (xml.LocalName)
                {
                    case "tab":
                        sb.Append('\t');
                        break;
                    case "br" or "cr":
                        sb.AppendLine();
                        break;
                }
            }
            else if (xml.NodeType == XmlNodeType.EndElement && xml.LocalName is "p")
            {
                sb.AppendLine();
            }
            else if (xml.NodeType == XmlNodeType.EndElement && xml.LocalName is "tc")
            {
                sb.Append(" | ");
            }
        }

        return sb.ToString();
    }
}
