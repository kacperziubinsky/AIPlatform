using System.ComponentModel.DataAnnotations;


namespace Offer.Models.Enums;

public enum WorkMode
{
    [Display(Name = "Remote")] Remote,
    [Display(Name = "Local")] Local,
    [Display(Name = "Hybrid")] Hybrid,
}