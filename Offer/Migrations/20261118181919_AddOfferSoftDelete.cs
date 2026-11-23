using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Offer.Migrations
{
    /// <inheritdoc />
    public partial class AddOfferSoftDelete : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "Offers",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Offers_AuthorId",
                table: "Offers",
                column: "AuthorId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Offers_AuthorId",
                table: "Offers");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "Offers");
        }
    }
}
