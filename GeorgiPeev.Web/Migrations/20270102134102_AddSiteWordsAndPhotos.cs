using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GeorgiPeev.Web.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteWordsAndPhotos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "site_photos",
                columns: table => new
                {
                    place = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    photo_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_site_photos", x => x.place);
                    table.ForeignKey(
                        name: "fk_site_photos_photos_photo_id",
                        column: x => x.photo_id,
                        principalTable: "photos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "site_words",
                columns: table => new
                {
                    key = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    text_bg = table.Column<string>(type: "character varying(12000)", maxLength: 12000, nullable: false),
                    text_en = table.Column<string>(type: "character varying(12000)", maxLength: 12000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_site_words", x => x.key);
                });

            migrationBuilder.CreateIndex(
                name: "ix_site_photos_photo_id",
                table: "site_photos",
                column: "photo_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "site_photos");

            migrationBuilder.DropTable(
                name: "site_words");
        }
    }
}
