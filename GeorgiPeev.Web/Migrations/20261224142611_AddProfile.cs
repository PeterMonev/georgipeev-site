using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GeorgiPeev.Web.Migrations
{
    /// <inheritdoc />
    public partial class AddProfile : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "site_profile",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    bio_bg = table.Column<string>(type: "character varying(6000)", maxLength: 6000, nullable: false),
                    bio_en = table.Column<string>(type: "character varying(6000)", maxLength: 6000, nullable: false),
                    spotify_url = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                    apple_music_url = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                    you_tube_url = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                    instagram_url = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                    facebook_url = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                    updated_utc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_site_profile", x => x.id);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "site_profile");
        }
    }
}
