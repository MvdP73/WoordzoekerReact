using FluentMigrator;

namespace Server.Data.Migrations;

[Migration(2025110801)]
public class InitialMigration : Migration
{
    public override void Up()
    {
        Create.Table("PuzzleStats")
            .WithColumn("Id").AsInt32().PrimaryKey().Identity()
            .WithColumn("PuzzleId").AsString(100).NotNullable()
            .WithColumn("StartTime").AsDateTime().NotNullable()
            .WithColumn("EndTime").AsDateTime().NotNullable()
            .WithColumn("DurationSeconds").AsInt32().NotNullable();
    }

    public override void Down()
    {
        Delete.Table("PuzzleStats");
    }
}