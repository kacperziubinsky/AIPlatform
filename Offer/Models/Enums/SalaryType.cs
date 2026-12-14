using System.ComponentModel.DataAnnotations;

namespace Offer.Models.Enums;

public enum SalaryType
{
    [Display(Name = "Brutto")] Gross,
    [Display(Name = "Netto")] Net,
}
