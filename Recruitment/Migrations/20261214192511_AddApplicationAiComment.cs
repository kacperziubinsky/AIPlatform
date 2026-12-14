using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Recruitment.Migrations
{
    /// <inheritdoc />
    public partial class AddApplicationAiComment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AiComment",
                table: "Applications",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AiComment",
                table: "Applications");
        }
    }
}
