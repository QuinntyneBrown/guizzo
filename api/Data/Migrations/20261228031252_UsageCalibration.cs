using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Guizzo.Data.Migrations
{
    /// <inheritdoc />
    public partial class UsageCalibration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CalibrationId",
                table: "Usages",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CalibrationId",
                table: "Usages");
        }
    }
}
