import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { RedactedLoggingInterceptor } from './common/redacted-logging.interceptor';

export async function configureApp(app: Awaited<ReturnType<typeof NestFactory.create>>) {
  app.use(helmet());
  app.useGlobalInterceptors(new RedactedLoggingInterceptor());
  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: origins,
    credentials: true,
  });
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('YATRI Mobility API')
    .setDescription('Versioned REST API & Realtime Gateway for YATRI Urban Mobility Platform')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, doc);
  return app;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await configureApp(app);
  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
  console.info(`YATRI API listening on http://localhost:${port}/api/v1 (Swagger: /api/docs)`);
}

if (require.main === module) {
  void bootstrap();
}
