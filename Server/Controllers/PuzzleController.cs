using Microsoft.AspNetCore.Mvc;
using Server.Core.Interfaces;
using Server.Core.Models;

namespace Server.Controllers;

[ApiController]
[Route("api/[controller]")] // De URL wordt dan: https://localhost:xxxx/api/puzzle
public class PuzzleController : ControllerBase
{
    private readonly IRepository<Puzzle> _repository;

    public PuzzleController(IRepository<Puzzle> repository)
    {
        _repository = repository;
    }

    [HttpPost("finish")]
    public async Task<IActionResult> FinishPuzzle([FromBody] Puzzle puzzleData)
    {
        if (puzzleData == null || string.IsNullOrEmpty(puzzleData.PuzzleId))
        {
            return BadRequest("Ongeldige puzzelgegevens ontvangen.");
        }

        try
        {
            await _repository.InsertAsync(puzzleData);

            return Ok(new
            {
                status = "Succes",
                message = "Puzzel resultaat succesvol opgeslagen in MySQL",
                receivedAt = DateTime.Now
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Interne serverfout: {ex.Message}");
        }
    }
}