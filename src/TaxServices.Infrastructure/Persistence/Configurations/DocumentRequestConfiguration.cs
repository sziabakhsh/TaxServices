using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaxServices.Domain.Cases;
using TaxServices.Domain.Clients;
using TaxServices.Domain.Documents;

namespace TaxServices.Infrastructure.Persistence.Configurations
{
    public class DocumentRequestConfiguration : IEntityTypeConfiguration<DocumentRequest>
    {
        public void Configure(EntityTypeBuilder<DocumentRequest> builder)
        {
            builder.ToTable("DocumentRequests");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.Id)
                .ValueGeneratedNever();

            builder.Property(x => x.Category)
                .HasConversion<int>();

            builder.Property(x => x.Status)
                .HasConversion<int>();

            builder.HasOne<TaxCase>()
                .WithMany()
                .HasForeignKey(x => x.TaxCaseId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne<Client>()
                .WithMany()
                .HasForeignKey(x => x.ClientId)
                .OnDelete(DeleteBehavior.NoAction);

            builder.HasIndex(x => new
            {
                x.TenantId,
                x.TaxCaseId,
                x.Status
            });
        }
    }
}
