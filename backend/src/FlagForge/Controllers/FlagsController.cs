using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace FlagForge.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FlagsController : ControllerBase
{
    private readonly ILogger<FlagsController> _logger;
    private readonly EnvironmentContext _context;

    public FlagsController(ILogger<FlagsController> logger)
    {
        _logger = logger;
        _context = new EnvironmentContext();
    }

    [HttpGet("{label}")]
    public async Task<IActionResult> GetFlags([FromRoute(Name = "label")] string label)
    {
        try
        {
            var environment =
                await _context.Environments
                    .FirstOrDefaultAsync(existingEnvironment => existingEnvironment.Label == label);

            if (environment == null)
            {
                return NotFound();
            }

            var flags = new List<FeatureFlag>();

            await using var connection = new SqlConnection(environment.ToConnectionString());
            await using var command = new SqlCommand("SELECT * FROM dbo.config", connection);

            await connection.OpenAsync();

            await using var reader = await command.ExecuteReaderAsync();

            while (await reader.ReadAsync())
            {
                var flag =
                    new FeatureFlag
                    {
                        Id = reader["id"] as int? ?? 0,
                        Description = reader["description"].ToString(),
                        ConfigValue = reader["config_value"] as int? ?? 0,
                        ConfigValueExtended = reader["config_value_extended"].ToString(),
                        LastModUser = reader["last_mod_user"].ToString(),
                        LastModDate = reader["last_mod_date"] as DateTime? ?? DateTime.MinValue
                    };

                flags.Add(flag);
            }

            return Ok(flags);
        }
        catch (SqlException error)
        {
            _logger.LogError(error, error.Message);
        }
        catch (Exception error)
        {
            _logger.LogError(error, error.Message);
        }

        return BadRequest();
    }

    [HttpPost("{label}")]
    public async Task<IActionResult> AddFlag([FromRoute(Name = "label")] string label, FeatureFlag flag)
    {
        try
        {
            var environment =
                await _context.Environments
                    .FirstOrDefaultAsync(existingEnvironment => existingEnvironment.Label == label);

            if (environment == null)
            {
                return NotFound();
            }

            var queryBuilder = new StringBuilder();
            queryBuilder.Append("INSERT INTO dbo.config ");
            queryBuilder.Append("(description, config_value, config_value_extended, last_mod_user, last_mod_date) ");
            queryBuilder.Append("VALUES (@description, @config_value, @config_value_extended, @last_mod_user, @last_mod_date);");
            queryBuilder.Append("SELECT SCOPE_IDENTITY();");

            var query = queryBuilder.ToString();

            await using var connection = new SqlConnection(environment.ToConnectionString());
            await using var command = new SqlCommand(query, connection);

            command.Parameters.AddWithValue("@description", flag.Description);
            command.Parameters.AddWithValue("@config_value", flag.ConfigValue);
            command.Parameters.AddWithValue("@config_value_extended", flag.ConfigValueExtended);
            command.Parameters.AddWithValue("@last_mod_user", flag.LastModUser);
            command.Parameters.AddWithValue("@last_mod_date", flag.LastModDate);

            await connection.OpenAsync();

            var id = await command.ExecuteScalarAsync();

            flag.Id = Convert.ToInt32(id);

            return Ok(flag);
        }
        catch (SqlException error)
        {
            _logger.LogError(error, error.Message);
        }
        catch (Exception error)
        {
            _logger.LogError(error, error.Message);
        }

        return BadRequest();
    }

    [HttpPut("{label}/{id}")]
    public async Task<IActionResult> UpdateFlag([FromRoute(Name = "label")] string label, [FromRoute(Name = "id")] int flagId, FeatureFlag flag)
    {
        try
        {
            var environment =
                await _context.Environments
                    .FirstOrDefaultAsync(existingEnvironment => existingEnvironment.Label == label);

            if (environment == null)
            {
                return NotFound();
            }

            var queryBuilder = new StringBuilder();
            queryBuilder.Append("UPDATE dbo.config SET ");
            queryBuilder.Append("description = @description, ");
            queryBuilder.Append("config_value = @config_value, ");
            queryBuilder.Append("config_value_extended = @config_value_extended, ");
            queryBuilder.Append("last_mod_user = @last_mod_user, ");
            queryBuilder.Append("last_mod_date = @last_mod_date ");
            queryBuilder.Append("WHERE id = @id");

            var query = queryBuilder.ToString();

            await using var connection = new SqlConnection(environment.ToConnectionString());
            await using var command = new SqlCommand(query, connection);

            command.Parameters.AddWithValue("@description", flag.Description);
            command.Parameters.AddWithValue("@config_value", flag.ConfigValue);
            command.Parameters.AddWithValue("@config_value_extended", flag.ConfigValueExtended);
            command.Parameters.AddWithValue("@last_mod_user", flag.LastModUser);
            command.Parameters.AddWithValue("@last_mod_date", flag.LastModDate);
            command.Parameters.AddWithValue("@id", flagId);

            await connection.OpenAsync();
            await command.ExecuteNonQueryAsync();

            return Ok(flag);
        }
        catch (SqlException error)
        {
            _logger.LogError(error, error.Message);
        }
        catch (Exception error)
        {
            _logger.LogError(error, error.Message);
        }

        return BadRequest();
    }

    [HttpDelete("{label}/{id}")]
    public async Task<IActionResult> DeleteFlag([FromRoute(Name = "label")] string label, [FromRoute(Name = "id")] int flagId)
    {
        try
        {
            var environment =
                await _context.Environments
                    .FirstOrDefaultAsync(existingEnvironment => existingEnvironment.Label == label);

            if (environment == null)
            {
                return NotFound();
            }

            var query = "DELETE FROM dbo.config WHERE id = @id";

            await using var connection = new SqlConnection(environment.ToConnectionString());
            await using var command = new SqlCommand(query, connection);

            command.Parameters.AddWithValue("@id", flagId);

            await connection.OpenAsync();
            await command.ExecuteNonQueryAsync();

            return NoContent();
        }
        catch (SqlException error)
        {
            _logger.LogError(error, error.Message);
        }
        catch (Exception error)
        {
            _logger.LogError(error, error.Message);
        }

        return BadRequest();
    }
}