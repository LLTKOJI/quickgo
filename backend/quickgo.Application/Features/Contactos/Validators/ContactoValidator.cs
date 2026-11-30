using FluentValidation;
using quickgo.Application.Features.Contactos.DTOs;

namespace quickgo.Application.Features.Contactos.Validators;

public class ContactoValidator : AbstractValidator<ContactoRequestDto> {
    public ContactoValidator() {
        RuleFor(x => x.NombreCompleto)
            .NotEmpty().WithMessage("El nombre es obligatorio.")
            .MaximumLength(120).WithMessage("El nombre no puede tener más de 120 caracteres.");

        RuleFor(x => x.Cargo)
            .MaximumLength(80).WithMessage("El cargo no puede tener más de 80 caracteres.");

        RuleFor(x => x.Telefono)
            .NotEmpty().WithMessage("El teléfono es obligatorio.")
            .MaximumLength(30).WithMessage("El teléfono no puede tener más de 30 caracteres.");

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("El correo electrónico es obligatorio.")
            .EmailAddress().WithMessage("El correo electrónico no tiene un formato válido.")
            .MaximumLength(150).WithMessage("El correo electrónico no puede tener más de 150 caracteres.");
    }
}
