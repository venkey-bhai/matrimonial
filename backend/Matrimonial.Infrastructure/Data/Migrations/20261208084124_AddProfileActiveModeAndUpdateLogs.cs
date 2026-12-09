using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Matrimonial.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddProfileActiveModeAndUpdateLogs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_matrimonial_profiles_IsPublished_IsArchived",
                table: "matrimonial_profiles");

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "matrimonial_profiles",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "profile_update_logs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    Message = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    UpdatedBy = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_profile_update_logs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_profile_update_logs_matrimonial_profiles_ProfileId",
                        column: x => x.ProfileId,
                        principalTable: "matrimonial_profiles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_matrimonial_profiles_IsPublished_IsActive_IsArchived",
                table: "matrimonial_profiles",
                columns: new[] { "IsPublished", "IsActive", "IsArchived" });

            migrationBuilder.CreateIndex(
                name: "IX_profile_update_logs_ProfileId_CreatedAtUtc",
                table: "profile_update_logs",
                columns: new[] { "ProfileId", "CreatedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "profile_update_logs");

            migrationBuilder.DropIndex(
                name: "IX_matrimonial_profiles_IsPublished_IsActive_IsArchived",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "matrimonial_profiles");

            migrationBuilder.CreateIndex(
                name: "IX_matrimonial_profiles_IsPublished_IsArchived",
                table: "matrimonial_profiles",
                columns: new[] { "IsPublished", "IsArchived" });
        }
    }
}
