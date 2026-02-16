
using MySqlConnector;
using Server.Core.Interfaces;
using Server.Core.Models;

namespace Server.Data;

public class PuzzleRepository : IRepository<Puzzle>
{
    private readonly string _connectionString;

    public PuzzleRepository(IConfiguration config)
    {
        _connectionString = config.GetConnectionString("DefaultConnection")
                            ?? throw new InvalidOperationException("Connection string niet gevonden!");
    }

    public async Task InsertAsync(Puzzle entity)
    {
        using var connection = new MySqlConnection(_connectionString);
        await connection.OpenAsync();

        const string sql = @"INSERT INTO PuzzleStats (PuzzleId, StartTime, EndTime, DurationSeconds) 
                             VALUES (@pid, @start, @end, @dur)";

        using var cmd = new MySqlCommand(sql, connection);
        cmd.Parameters.AddWithValue("@pid", entity.PuzzleId);
        cmd.Parameters.AddWithValue("@start", entity.StartTime);
        cmd.Parameters.AddWithValue("@end", entity.EndTime);
        cmd.Parameters.AddWithValue("@dur", entity.DurationSeconds);

        await cmd.ExecuteNonQueryAsync();
    }
}