import 'dotenv/config';
import 'reflect-metadata';
import { Module, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import helmet from 'helmet';
import { AiController } from './ai';
import { AuthController, JwtGuard } from './auth';
import { dbOptions } from './data-source';
import { Note, User } from './entities';
import { NotesController } from './notes';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET belum diatur di .env');

@Module({
  imports: [
    TypeOrmModule.forRoot(dbOptions),
    TypeOrmModule.forFeature([User, Note]),
    JwtModule.register({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: '1h' } }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
  ],
  controllers: [AuthController, NotesController, AiController],
  providers: [JwtGuard],
})
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Di balik reverse proxy hosting: baca IP asli dari X-Forwarded-For agar rate limit per pengguna
  app.set('trust proxy', 1);
  app.use(helmet());
  // Beberapa origin dipisah koma, tanpa garis miring di akhir
  const origins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim());
  app.enableCors({ origin: origins });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
  await app.listen(process.env.PORT || 3000, '0.0.0.0');
}
bootstrap();
