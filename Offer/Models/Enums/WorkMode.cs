using System.ComponentModel.DataAnnotations;


namespace Offer.Models.Enums;

public enum WorkMode
{
    [Display(Name = "Zdalnie")] Remote,
    [Display(Name = "Na miejscu")] Local,
    [Display(Name = "Hybrydowo")] Hybrid,
}