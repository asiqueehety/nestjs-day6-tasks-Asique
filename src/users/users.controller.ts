import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UsersService } from './users.service';
import {
  CreateUserDto,
  UpdateUserDto,
  QueryUsersDto,
  DeleteUserDto,
  BulkUpsertDto,
  CursorQueryDto,
  SearchQueryDto,
} from './dto/user.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body(ValidationPipe) createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  // Task 2, 3, 4: Query with operators, projection, pagination
  @Get()
  findAll(@Query(ValidationPipe) queryDto: QueryUsersDto) {
    return this.usersService.findAll(queryDto);
  }

  // Task 7: Cursor Pagination
  @Get('cursor')
  findWithCursor(@Query(ValidationPipe) cursorDto: CursorQueryDto) {
    return this.usersService.findWithCursor(cursorDto);
  }

  // Task 8: Text Search with Score
  @Get('search')
  searchWithScore(@Query(ValidationPipe) searchDto: SearchQueryDto) {
    return this.usersService.searchWithScore(searchDto);
  }

  // Task 10: Stats Aggregation
  @Get('stats')
  getStats() {
    return this.usersService.getStats();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(ValidationPipe) updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(id, updateUserDto);
  }

  // Task 5: Soft-Delete with Audit
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  softDelete(
    @Param('id') id: string,
    @Body(ValidationPipe) deleteDto: DeleteUserDto,
  ) {
    return this.usersService.softDelete(id, deleteDto);
  }

  // Task 5: Restore soft-deleted user
  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  restore(@Param('id') id: string) {
    return this.usersService.restore(id);
  }

  // Task 9: Bulk Upsert
  @Post('bulk-upsert')
  @HttpCode(HttpStatus.OK)
  bulkUpsert(@Body(ValidationPipe) bulkUpsertDto: BulkUpsertDto) {
    return this.usersService.bulkUpsert(bulkUpsertDto.users);
  }

  // Hard delete (for testing)
  @Delete(':id/hard')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
