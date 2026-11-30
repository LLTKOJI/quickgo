using quickgo.Domain.entities;

namespace quickgo.Application.Interfaces;

public interface IContactoRepository {
    Task<IEnumerable<Contacto>> ListarAsync(Guid empresaId, bool? activo);
    Task<Contacto?> GetByIdAsync(Guid empresaId, Guid id);
    Task<Contacto> AddAsync(Contacto contacto);
    Task UpdateAsync(Contacto contacto);
}
