import { IsBoolean, IsOptional, IsString, Length, Matches } from 'class-validator';

export class RequestOtpDto {
  @IsString()
  @Length(6, 20)
  phone!: string;
}

export class VerifyOtpDto {
  @IsString()
  @Length(6, 20)
  phone!: string;

  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;

  /** Згода з правилами користування сайтом */
  @IsOptional()
  @IsBoolean()
  acceptTerms?: boolean;

  /** Окрема згода на обробку персональних даних */
  @IsOptional()
  @IsBoolean()
  acceptPersonalData?: boolean;
}
