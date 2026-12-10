using System.ComponentModel.DataAnnotations;
using System.Reflection;
using Offer.DTOs;

namespace Offer.Extensions;

public static class EnumExtensions
{
    public static string GetDisplayName(this Enum enumValue)
    {
        return enumValue.GetType()
            .GetMember(enumValue.ToString())
            .First()
            .GetCustomAttribute<DisplayAttribute>()
            ?.GetName() ?? enumValue.ToString();
    }

    public static List<EnumOptionDto> ToOptionList<TEnum>() where TEnum : struct, Enum
    {
        return Enum.GetValues<TEnum>()
            .Select(e => new EnumOptionDto(
                Id: Convert.ToInt32(e),
                Name: e.ToString(),
                DisplayName: e.GetDisplayName()
            ))
            .ToList();
    }
}