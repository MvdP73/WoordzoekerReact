namespace Server.Core.Models
{
    public class Puzzle
    {
        public int Id { get; set; }
        public string PuzzleId { get; set; } = string.Empty;
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public int DurationSeconds => (int)(EndTime - StartTime).TotalSeconds;
    }
}
