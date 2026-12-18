using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TaxServices.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddDocumentRequests : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "DocumentRequestId",
                table: "Documents",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "DocumentRequests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TaxCaseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ClientId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Category = table.Column<int>(type: "int", nullable: false),
                    Note = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedByUserId = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: true),
                    FulfilledAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DocumentRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DocumentRequests_Clients_ClientId",
                        column: x => x.ClientId,
                        principalTable: "Clients",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_DocumentRequests_TaxCases_TaxCaseId",
                        column: x => x.TaxCaseId,
                        principalTable: "TaxCases",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Documents_DocumentRequestId",
                table: "Documents",
                column: "DocumentRequestId");

            migrationBuilder.CreateIndex(
                name: "IX_DocumentRequests_ClientId",
                table: "DocumentRequests",
                column: "ClientId");

            migrationBuilder.CreateIndex(
                name: "IX_DocumentRequests_TaxCaseId",
                table: "DocumentRequests",
                column: "TaxCaseId");

            migrationBuilder.CreateIndex(
                name: "IX_DocumentRequests_TenantId_TaxCaseId_Status",
                table: "DocumentRequests",
                columns: new[] { "TenantId", "TaxCaseId", "Status" });

            migrationBuilder.AddForeignKey(
                name: "FK_Documents_DocumentRequests_DocumentRequestId",
                table: "Documents",
                column: "DocumentRequestId",
                principalTable: "DocumentRequests",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Documents_DocumentRequests_DocumentRequestId",
                table: "Documents");

            migrationBuilder.DropTable(
                name: "DocumentRequests");

            migrationBuilder.DropIndex(
                name: "IX_Documents_DocumentRequestId",
                table: "Documents");

            migrationBuilder.DropColumn(
                name: "DocumentRequestId",
                table: "Documents");
        }
    }
}
