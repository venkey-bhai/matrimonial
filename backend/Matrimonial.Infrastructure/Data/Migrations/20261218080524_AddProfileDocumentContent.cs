using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Matrimonial.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddProfileDocumentContent : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "profile_document_contents",
                columns: table => new
                {
                    DocumentId = table.Column<Guid>(type: "uuid", nullable: false),
                    Data = table.Column<byte[]>(type: "bytea", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_profile_document_contents", x => x.DocumentId);
                    table.ForeignKey(
                        name: "FK_profile_document_contents_profile_documents_DocumentId",
                        column: x => x.DocumentId,
                        principalTable: "profile_documents",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "profile_document_contents");
        }
    }
}
