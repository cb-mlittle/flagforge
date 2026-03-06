using System;
using System.Threading.Tasks;

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace FlagForge.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EnvironmentsController : ControllerBase
{
    private readonly ILogger<EnvironmentsController> _logger;
    private readonly EnvironmentContext _context;

    public EnvironmentsController(ILogger<EnvironmentsController> logger)
    {
        _logger = logger;
        _context = new EnvironmentContext();
    }

    [HttpGet]
    public async Task<IActionResult> GetEnvironments()
    {
        try
        {
            var environments =
                await _context.Environments
                    .ToListAsync();

            return Ok(environments);
        }
        catch (Exception error)
        {
            _logger.LogError(error, error.Message);
        }

        return BadRequest();
    }

    [HttpPost]
    public async Task<IActionResult> AddEnvironment([FromBody] Environment environment)
    {
        try
        {
            var newEnvironment =
                await _context.Environments
                    .AddAsync(environment);

            await _context.SaveChangesAsync();

            return Ok(newEnvironment.Entity);
        }
        catch (DbUpdateException error)
        {
            _logger.LogError(error, error.Message);
        }
        catch (Exception error)
        {
            _logger.LogError(error, error.Message);
        }

        return BadRequest();
    }

    [HttpPut("{label}")]
    public async Task<IActionResult> UpdateEnvironment([FromRoute(Name = "label")] string label, Environment environment)
    {
        try
        {
            var updatedEnvironment =
                await _context.Environments
                    .FirstOrDefaultAsync(existingEnvironment => existingEnvironment.Label == label);

            if (updatedEnvironment == null)
            {
                return NotFound();
            }

            updatedEnvironment.Label = environment.Label;
            updatedEnvironment.DbHost = environment.DbHost;
            updatedEnvironment.DbName = environment.DbName;
            updatedEnvironment.DbUsername = environment.DbUsername;
            updatedEnvironment.DbPassword = environment.DbPassword;

            await _context.SaveChangesAsync();

            return Ok(updatedEnvironment);
        }
        catch (DbUpdateException error)
        {
            _logger.LogError(error, error.Message);
        }
        catch (Exception error)
        {
            _logger.LogError(error, error.Message);
        }

        return BadRequest();
    }

    [HttpDelete("{label}")]
    public async Task<IActionResult> DeleteEnvironment([FromRoute(Name = "label")] string label)
    {
        try
        {
            var deletedEnvironment =
                await _context.Environments
                    .FirstOrDefaultAsync(existingEnvironment => existingEnvironment.Label == label);

            if (deletedEnvironment == null)
            {
                return NotFound();
            }

            _context.Environments
                .Remove(deletedEnvironment);

            await _context.SaveChangesAsync();

            return NoContent();
        }
        catch (DbUpdateException error)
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