using System.Text.Json.Serialization;

namespace FlagForge;

public class Environment
{
    public int Id { get; set; }

    [JsonPropertyName("label")]
    public string? Label { get; set; }

    [JsonPropertyName("db_host")]
    public string? DbHost { get; set; }

    [JsonPropertyName("db_name")]
    public string? DbName { get; set; }

    [JsonPropertyName("db_user")]
    public string? DbUsername { get; set; }

    [JsonPropertyName("db_pass")]
    public string? DbPassword { get; set; }

    public string ToConnectionString()
    {
        return $"Server={DbHost};Database={DbName};User Id={DbUsername};Password={DbPassword};TrustServerCertificate=True;";
    }
}