import { Body, CanActivate, ConflictException, Controller, ExecutionContext, HttpCode, Injectable, Post, UnauthorizedException, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from './entities';

export class AuthDto {
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(72) password: string;
}

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private jwt: JwtService) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const [type, token] = (req.headers.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Token tidak ada');
    try {
      req.user = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Token tidak valid atau kedaluwarsa');
    }
    return true;
  }
}

@Controller('auth')
export class AuthController {
  constructor(@InjectRepository(User) private users: Repository<User>, private jwt: JwtService) {}

  @Post('register')
  async register(@Body() { email, password }: AuthDto) {
    if (await this.users.findOneBy({ email })) throw new ConflictException('Email sudah terdaftar');
    const user = await this.users.save({ email, password: await bcrypt.hash(password, 10) });
    return { id: user.id, email: user.email };
  }

  // Rate limit: maksimal 5 percobaan per menit per IP
  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(@Body() { email, password }: AuthDto) {
    const user = await this.users.findOneBy({ email });
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new UnauthorizedException('Email atau password salah');
    return { accessToken: await this.jwt.signAsync({ sub: user.id, email }) };
  }
}
