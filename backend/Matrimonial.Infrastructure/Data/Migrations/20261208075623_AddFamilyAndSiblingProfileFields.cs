using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Matrimonial.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddFamilyAndSiblingProfileFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "PartnerPreferences",
                table: "matrimonial_profiles",
                type: "character varying(4000)",
                maxLength: 4000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(2000)",
                oldMaxLength: 2000,
                oldNullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BrothersCount",
                table: "matrimonial_profiles",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Complexion",
                table: "matrimonial_profiles",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ContactPhone",
                table: "matrimonial_profiles",
                type: "character varying(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FamilyType",
                table: "matrimonial_profiles",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FamilyValues",
                table: "matrimonial_profiles",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FatherName",
                table: "matrimonial_profiles",
                type: "character varying(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FatherOccupation",
                table: "matrimonial_profiles",
                type: "character varying(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Gothram",
                table: "matrimonial_profiles",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MarriedBrothersCount",
                table: "matrimonial_profiles",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "MarriedSistersCount",
                table: "matrimonial_profiles",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "MotherName",
                table: "matrimonial_profiles",
                type: "character varying(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MotherOccupation",
                table: "matrimonial_profiles",
                type: "character varying(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NativePlace",
                table: "matrimonial_profiles",
                type: "character varying(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SiblingsDetails",
                table: "matrimonial_profiles",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SistersCount",
                table: "matrimonial_profiles",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "StarNakshatra",
                table: "matrimonial_profiles",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SubCaste",
                table: "matrimonial_profiles",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BrothersCount",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "Complexion",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "ContactPhone",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "FamilyType",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "FamilyValues",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "FatherName",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "FatherOccupation",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "Gothram",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "MarriedBrothersCount",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "MarriedSistersCount",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "MotherName",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "MotherOccupation",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "NativePlace",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "SiblingsDetails",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "SistersCount",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "StarNakshatra",
                table: "matrimonial_profiles");

            migrationBuilder.DropColumn(
                name: "SubCaste",
                table: "matrimonial_profiles");

            migrationBuilder.AlterColumn<string>(
                name: "PartnerPreferences",
                table: "matrimonial_profiles",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(4000)",
                oldMaxLength: 4000,
                oldNullable: true);
        }
    }
}
