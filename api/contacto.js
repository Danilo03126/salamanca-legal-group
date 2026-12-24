import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

function limpiar(valor) {
    return typeof valor === 'string' ? valor.trim() : ''
}

function escaparHTML(texto) {
    return texto.replace(/[&<>"']/g, (caracter) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[caracter])
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST')
        return res.status(405).json({
            error: 'Método no permitido.',
        })
    }

    try {
        if (!process.env.RESEND_API_KEY) {
            return res.status(500).json({
                error: 'El servicio de correo no está configurado.',
            })
        }

        const nombre = limpiar(req.body?.nombre)
        const email = limpiar(req.body?.email).toLowerCase()
        const motivo = limpiar(req.body?.motivo)
        const mensaje = limpiar(req.body?.mensaje)

        if (!nombre || !email || !motivo || !mensaje) {
            return res.status(400).json({
                error: 'Completa todos los campos.',
            })
        }

        if (
            nombre.length > 120 ||
            email.length > 254 ||
            motivo.length > 100 ||
            mensaje.length > 5000
        ) {
            return res.status(400).json({
                error: 'Uno de los campos supera el límite permitido.',
            })
        }

        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

        if (!emailValido.test(email)) {
            return res.status(400).json({
                error: 'Introduce un correo electrónico válido.',
            })
        }

        const resultado = await resend.emails.send({
            from: 'Salamanca Legal Group <onboarding@resend.dev>',
            to: ['Kristhiansasa@gmail.com'],
            replyTo: email,
            subject: `Nueva solicitud de contacto: ${motivo}`,
            text: `
Nueva solicitud desde Salamanca Legal Group.

Nombre: ${nombre}
Correo: ${email}
Área de interés: ${motivo}

Mensaje:
${mensaje}
      `,
            html: `
        <h2>Nueva solicitud de contacto</h2>
        <p><strong>Nombre:</strong> ${escaparHTML(nombre)}</p>
        <p><strong>Correo:</strong> ${escaparHTML(email)}</p>
        <p><strong>Área de interés:</strong> ${escaparHTML(motivo)}</p>
        <hr />
        <p><strong>Mensaje:</strong></p>
        <p>${escaparHTML(mensaje).replace(/\n/g, '<br>')}</p>
      `,
        })

        if (resultado.error) {
            console.error('Error de Resend:', resultado.error)

            return res.status(502).json({
                error: 'No se pudo enviar la solicitud. Inténtalo nuevamente.',
            })
        }

        return res.status(200).json({
            success: true,
            message: 'Solicitud enviada correctamente.',
        })

    } catch (error) {
        console.error('Error al enviar contacto:', error)

        return res.status(500).json({
            error: 'Ocurrió un error al enviar la solicitud.',
        })
    }
}
