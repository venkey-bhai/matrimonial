namespace Matrimonial.Api.Extensions;

public static class ConfigurationExtensions
{
    /// <summary>
    /// Loads key=value pairs from a local .env file if present, without overwriting
    /// process environment variables. Keeps secrets out of source control.
    /// </summary>
    public static IConfigurationBuilder AddDotEnvIfPresent(this IConfigurationBuilder builder)
    {
        var envValues = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);
        var searchDir = new DirectoryInfo(Directory.GetCurrentDirectory());

        while (searchDir is not null)
        {
            var candidate = Path.Combine(searchDir.FullName, ".env");
            if (File.Exists(candidate))
            {
                foreach (var rawLine in File.ReadAllLines(candidate))
                {
                    var line = rawLine.Trim();
                    if (string.IsNullOrEmpty(line) || line.StartsWith('#'))
                    {
                        continue;
                    }

                    var separatorIndex = line.IndexOf('=');
                    if (separatorIndex <= 0)
                    {
                        continue;
                    }

                    var key = line[..separatorIndex].Trim();
                    var value = line[(separatorIndex + 1)..].Trim().Trim('"');

                    if (Environment.GetEnvironmentVariable(key) is null && !string.IsNullOrEmpty(key))
                    {
                        envValues[key] = value;
                    }
                }
                break;
            }

            searchDir = searchDir.Parent;
        }

        if (envValues.Count > 0)
        {
            builder.AddInMemoryCollection(envValues);
        }

        return builder;
    }
}
