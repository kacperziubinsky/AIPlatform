using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Offer.Migrations
{
    /// <inheritdoc />
    public partial class AddOfferWorkModeAndLocation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Location",
                table: "Offers",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "WorkMode",
                table: "Offers",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Location",
                table: "Offers");

            migrationBuilder.DropColumn(
                name: "WorkMode",
                table: "Offers");
        }
    }
}
