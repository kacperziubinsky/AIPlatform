using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Offer.Migrations
{
    /// <inheritdoc />
    public partial class AddOfferSalaryRange : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "SalaryMax",
                table: "Offers",
                type: "numeric",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "SalaryMin",
                table: "Offers",
                type: "numeric",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SalaryType",
                table: "Offers",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Keep existing salaries: a single value becomes a range with equal ends.
            migrationBuilder.Sql("UPDATE \"Offers\" SET \"SalaryMin\" = \"Salary\", \"SalaryMax\" = \"Salary\" WHERE \"Salary\" > 0;");

            migrationBuilder.DropColumn(
                name: "Salary",
                table: "Offers");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "Salary",
                table: "Offers",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.Sql("UPDATE \"Offers\" SET \"Salary\" = COALESCE(\"SalaryMax\", \"SalaryMin\", 0);");

            migrationBuilder.DropColumn(
                name: "SalaryMax",
                table: "Offers");

            migrationBuilder.DropColumn(
                name: "SalaryMin",
                table: "Offers");

            migrationBuilder.DropColumn(
                name: "SalaryType",
                table: "Offers");
        }
    }
}
