using Microsoft.EntityFrameworkCore;

namespace FlagForge;

public class EnvironmentContext : DbContext
{
    public EnvironmentContext(DbContextOptions<EnvironmentContext> options)
        : base(options)
    {
    }

    public EnvironmentContext()
    {
    }

    public DbSet<Environment> Environments { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        optionsBuilder.UseSqlite("Data Source=data/environments.db");
    }
}