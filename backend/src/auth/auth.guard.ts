import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SupabaseService } from '../supabase/supabase.service';

export type Role = 'customer' | 'admin';
export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export const ROLES_KEY = 'roles';
/** Restrict a route/controller to the given roles. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/**
 * Verifies the Supabase access token, requires a verified email,
 * loads the role from `profiles`, and enforces @Roles().
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header: string = req.headers['authorization'] || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException('Please sign in');

    const { data, error } = await this.supabase.client.auth.getUser(token);
    if (error || !data.user) throw new UnauthorizedException('Session expired, please sign in again');
    if (!data.user.email_confirmed_at) {
      throw new ForbiddenException('Please verify your email address first');
    }

    const { data: profile } = await this.supabase.client
      .from('profiles')
      .select('role, full_name')
      .eq('id', data.user.id)
      .single();

    const user: AuthUser = {
      id: data.user.id,
      email: data.user.email!,
      fullName: profile?.full_name || '',
      role: (profile?.role as Role) || 'customer',
    };
    req.user = user;

    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (required?.length && !required.includes(user.role)) {
      throw new ForbiddenException('Admin access required');
    }
    return true;
  }
}
