import {
  IsString,
  IsEmail,
  IsOptional,
  IsNumber,
  Min,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  age?: number;

  @IsOptional()
  @IsString()
  phone?: string;
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  age?: number;

  @IsOptional()
  @IsString()
  phone?: string;
}

// Task 2: Query Operators v2
export class QueryUsersDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  age?: number;

  @IsOptional()
  @IsString()
  ageIn?: string; // Comma-separated: "20,25,30"

  @IsOptional()
  @IsString()
  ageNin?: string; // Comma-separated: "30,40"

  @IsOptional()
  @IsString()
  nameRegex?: string; // Regex pattern: "^sa.*"

  @IsOptional()
  @IsString()
  hasPhone?: string; // "true" or "false"

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  pageSize?: number;

  @IsOptional()
  @IsString()
  sort?: string;

  @IsOptional()
  @IsString()
  includeDeleted?: string; // "true" to include deleted users

  // Task 3: Projection Presets
  @IsOptional()
  @IsString()
  fields?: string; // "basic" | "admin" | "custom:name,email,age"
}

// Task 7: Cursor Pagination
export class CursorQueryDto {
  @IsOptional()
  @IsString()
  after?: string; // ObjectId cursor

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;
}

// Task 8: Text Search
export class SearchQueryDto {
  @IsString()
  @IsNotEmpty()
  q: string; // Search query

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;
}

// Task 5: Soft-Delete with Audit
export class DeleteUserDto {
  @IsOptional()
  @IsString()
  deletedBy?: string;

  @IsOptional()
  @IsString()
  deleteReason?: string;
}

// Task 9: Bulk Upsert
export class BulkUpsertUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  age?: number;

  @IsOptional()
  @IsString()
  phone?: string;
}

export class BulkUpsertDto {
  users: BulkUpsertUserDto[];
}
