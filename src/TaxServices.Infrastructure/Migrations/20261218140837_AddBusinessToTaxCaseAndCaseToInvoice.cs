using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TaxServices.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddBusinessToTaxCaseAndCaseToInvoice : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "BusinessId",
                table: "TaxCases",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "TaxCaseId",
                table: "Invoices",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_TaxCases_BusinessId",
                table: "TaxCases",
                column: "BusinessId");

            migrationBuilder.CreateIndex(
                name: "IX_Invoices_TaxCaseId",
                table: "Invoices",
                column: "TaxCaseId");

            migrationBuilder.AddForeignKey(
                name: "FK_Invoices_TaxCases_TaxCaseId",
                table: "Invoices",
                column: "TaxCaseId",
                principalTable: "TaxCases",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TaxCases_Businesses_BusinessId",
                table: "TaxCases",
                column: "BusinessId",
                principalTable: "Businesses",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Invoices_TaxCases_TaxCaseId",
                table: "Invoices");

            migrationBuilder.DropForeignKey(
                name: "FK_TaxCases_Businesses_BusinessId",
                table: "TaxCases");

            migrationBuilder.DropIndex(
                name: "IX_TaxCases_BusinessId",
                table: "TaxCases");

            migrationBuilder.DropIndex(
                name: "IX_Invoices_TaxCaseId",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "BusinessId",
                table: "TaxCases");

            migrationBuilder.DropColumn(
                name: "TaxCaseId",
                table: "Invoices");
        }
    }
}
