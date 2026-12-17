import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';

const HTTP_REASONS: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  413: 'Payload Too Large',
  422: 'Unprocessable Entity',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

/**
 * AllExceptionsFilter - menerjemahkan error dari microservice (RpcException)
 * menjadi respon HTTP yang rapi untuk klien.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Gateway');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    // Error dari microservice
    if (exception instanceof RpcException) {
      const raw = exception.getError();
      if (typeof raw === 'object' && raw !== null && 'code' in raw && 'message' in raw) {
        const { code, message } = raw as { code: number; message: string };
        const status = Number(code) || HttpStatus.BAD_REQUEST;
        response.status(status).json({
          statusCode: status,
          message,
          error: HTTP_REASONS[status] || 'Error',
        });
        return;
      }
      const status = HttpStatus.BAD_REQUEST;
      response.status(status).json({
        statusCode: status,
        message: typeof raw === 'string' ? raw : 'Terjadi kesalahan pada service',
        error: 'Bad Request',
      });
      return;
    }

    // Error HTTP standar (termasuk ValidationPipe, UnauthorizedException, dll.)
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body: any = exception.getResponse();
      response.status(status).json({
        statusCode: status,
        message:
          typeof body === 'string'
            ? body
            : Array.isArray(body?.message)
              ? body.message.join(', ')
              : body?.message || exception.message,
        error: body?.error || HTTP_REASONS[status] || 'Error',
      });
      return;
    }

    // Error object polos dari microservice: { code, message }
    if (
      typeof exception === 'object' &&
      exception !== null &&
      'code' in exception &&
      'message' in exception
    ) {
      const { code, message } = exception as { code: number; message: string };
      const status = Number(code) || HttpStatus.BAD_REQUEST;
      response.status(status).json({
        statusCode: status,
        message: typeof message === 'string' ? message : 'Terjadi kesalahan',
        error: HTTP_REASONS[status] || 'Error',
      });
      return;
    }

    // Error tak terduga
    this.logger.error(
      'Unhandled exception: ' + JSON.stringify(exception, Object.getOwnPropertyNames(exception ?? {})),
      exception instanceof Error ? exception.stack : String(exception),
    );
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: 500,
      message: 'Terjadi kesalahan pada server',
      error: 'Internal Server Error',
    });
  }
}
