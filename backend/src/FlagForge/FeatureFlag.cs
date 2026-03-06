using System;
using System.Text.Json.Serialization;

namespace FlagForge;

public class FeatureFlag
{
    [JsonPropertyName("id")]
    public int Id { get; set; }

    [JsonPropertyName("description")]
    public string? Description { get; set; }

    [JsonPropertyName("config_value")]
    public int ConfigValue { get; set; }

    [JsonPropertyName("config_value_extended")]
    public string? ConfigValueExtended { get; set; }

    [JsonPropertyName("last_mod_user")]
    public string? LastModUser { get; set; }

    [JsonPropertyName("last_mod_date")]
    public DateTime LastModDate { get; set; }
}