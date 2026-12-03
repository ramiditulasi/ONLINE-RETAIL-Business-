import { Global, Module } from '@nestjs/common';
import { SupabaseService } from './supabase.service';
import { AuthGuard } from '../auth/auth.guard';

@Global()
@Module({
  providers: [SupabaseService, AuthGuard],
  exports: [SupabaseService, AuthGuard],
})
export class SupabaseModule {}
