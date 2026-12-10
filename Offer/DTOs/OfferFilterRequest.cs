using System.ComponentModel.DataAnnotations;
using Offer.Models.Enums;

namespace Offer.DTOs;

public record OfferFilterRequest
{
    public const int DefaultPageSize = 20;
    public const int MaxPageSize = 100;

    public string? SearchTerm { get; init; }
    public Category? Category { get; init; }
    public Experience? Experience { get; init; }
    public WorkMode? WorkMode { get; init; }
    public string? Location { get; init; }
    public string? Company { get; init; }
    public decimal? MinSalary { get; init; }
    public decimal? MaxSalary { get; init; }

    [Range(1, int.MaxValue)]
    public int Page { get; init; } = 1;

    [Range(1, MaxPageSize)]
    public int PageSize { get; init; } = DefaultPageSize;
}
