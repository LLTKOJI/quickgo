using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using quickgo.Domain.entities;

namespace quickgo.Infrastructure.Data.Configurations;

public class ContactoConfiguration : IEntityTypeConfiguration<Contacto>
{
    public void Configure(EntityTypeBuilder<Contacto> builder)
    {
        builder.ToTable("contactos");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();
        builder.HasOne<Empresa>().WithMany()
            .HasForeignKey(c => c.EmpresaId).OnDelete(DeleteBehavior.Restrict);

        builder.Property(c => c.NombreCompleto).HasMaxLength(120).IsRequired();
        builder.Property(c => c.Cargo).HasMaxLength(80);
        builder.Property(c => c.Telefono).HasMaxLength(30).IsRequired();
        builder.Property(c => c.Email).HasMaxLength(150).IsRequired();
        builder.Property(c => c.Activo).IsRequired();
        builder.HasIndex(c => new { c.EmpresaId, c.NombreCompleto })
            .HasDatabaseName("ix_contactos_empresa_nombre");
    }
}
