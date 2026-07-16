class mailFunction {
    exec(parameters) {
    //   const imagenLogos = 'https://storage.googleapis.com/storage-payku-prd/public/img/payku2020_2.svg';
      const subject = 'Código de validación';
      
      // Mapeo de cu2aId a mensajes de operaci&oacute;n
      const operationMessages = {
        1: 'realizar su transferencia',
        4: 'activar las transferencias',
        5: 'crear el token',
        6: 'realizar la anulaci&oacute;n',
        7: 'configurar la informaci&oacute;n bancaria',
        8: 'configurar el dep&oacute;sito',
        9: 'crear el cup&oacute;n',
        10: 'realizar el retiro',
      };
      
      const cu2aId = parameters.cu2aId || 1; // Default a transferencia si no se proporciona
      const operationMessage = operationMessages[cu2aId] || 'realizar la operaci&oacute;n';
      
      const html = `<!DOCTYPE html>
      <head>
        <style>
            @import url(https://fonts.googleapis.com/css?family=Nunito:200,300,400,600,700,900);
            body {
                font-family: 'Nunito', sans-serif;
                margin: 0;
                overflow-x: hidden;
                color: #000;
                font-size: 14px;
                padding: 0;
                -webkit-text-size-adjust: 100%;
                -ms-text-size-adjust: 100%;
            }
        </style>

    </head>
    <body>
    
        <div style='background: #FFF;width: fit-content;padding: 32px;border-radius: 16px;margin: 32px auto 0;border: 1px solid #D5DDE4;'>
            <table style='width:500px;table-layout:fixed'>
                <tr>
                    <th>
                        <img src='https://storage.googleapis.com/storage-payku-prd/public/img/logo_payku.png' style='width: 156px; margin: 8px auto;' />
                    </th>
                </tr>
            </table>
            <table style='width: 500px; table-layout: fixed;' align='center'>
                <tbody>
                    <tr>
                        <td align='center' style='font-size:20px;padding-top:10px'>
                            ${parameters.logo ? '<img src="' + parameters.logo + '" />' : ''}
                        </td>
                    </tr>
                </tbody>
            </table>
            <table>
                <tr>
                    <td>
                        <table style='width: 500px; table-layout: fixed;'>
                            <tr>
                                <td>
                                    <table style='width: 100%;'>
                                        <tr>
                                            <td>
                                              <span style='font-weight: bold;'>Estimado (a):</span> ${parameters.email}
                                                    <p align='start' font-size:16px;font-family:Proxima Nova,Helvetica,Arial,sans-serif;color:#777777;text-decoration:none;color:#777777;text-decoration:none;border-radius:5px;padding:27px 18px;display:block;'>
                                                        <span> Por razones de seguridad, copie y pegue el siguiente c&oacute;digo de 6 d&iacute;gitos para ${operationMessage}.<br></span>
                                                    </p>
                                                    <div class="verification-code" style="text-align: center; margin: 30px 0;">
                                                        <div class="code-number" style="font-size: 36px; font-weight: bold; color: #333; background-color: #f8f9fa; padding: 20px; border-radius: 8px; display: inline-block; letter-spacing: 3px;">
                                                                ${parameters.code}
                                                        </div>
                                                    </div>
                                            </td>
                                        </tr>
                                        <tr>
                                            <table style='width: 500px; table-layout: fixed;'>
                                                <tr>
                                                    <td align='center'>
                                                        <p style='line-height: 1.5em; font-size: 11px; text-align: center; color: #999999; margin-top:0px;'>Correo enviado a trav&eacute;s de Payku SpA. | Todos los derechos reservados<br /><a href='https://payku.cl/' style='color:#5c4ac7; text-decoration: none; font-size: 0.8em;'>Recuerde que payku s&oacute;lo es responsable de recaudar pagos por cuenta de terceros de transacciones acordadas previamente entre las partes. </a></p>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td align='center'>
                                                        <p style='font-size: 10px;'>Esperando agregar valor a tu negocio, saluda atentamente:</p>
                                                        <p style='font-size: 10px;'>El equipo Payku.</p>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td align='center'>
                                                        <img src='https://storage.googleapis.com/storage-payku-prd/public/img/payku-logos-v2/payku_gris_2021.png' class='logo-payku-grey' style='width: 35px;height: 30px;margin: 8px;' />
                                                    </td>
                                                </tr>
                                            </table>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </div>
    </body>`;
      return { subject, html };
    }
  }
  export default mailFunction;