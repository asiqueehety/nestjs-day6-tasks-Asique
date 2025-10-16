import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import {
  CreateUserDto,
  UpdateUserDto,
  QueryUsersDto,
  DeleteUserDto,
  BulkUpsertUserDto,
  CursorQueryDto,
  SearchQueryDto,
} from './dto/user.dto';
import { paginate, PaginatedResult } from '../common/utils/paginate.util';
import {
  FIELD_WHITELIST,
  BASIC_FIELDS,
  ADMIN_FIELDS,
  DEFAULT_HIDDEN_FIELDS,
} from './constants/field-whitelist';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  // Create User (with case-insensitive email uniqueness check)
  async create(createUserDto: CreateUserDto): Promise<User> {
    const emailLower = createUserDto.email.toLowerCase();

    // Check for existing email (case-insensitive)
    const existingUser = await this.userModel.findOne({ emailLower }).exec();
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const user = new this.userModel({
      ...createUserDto,
      emailLower,
    });

    return user.save();
  }

  // Task 2, 3, 4: Query with operators, projection, pagination
  async findAll(queryDto: QueryUsersDto): Promise<PaginatedResult<User>> {
    // Build filter with advanced operators
    const filter = this.buildFilter(queryDto);

    // Resolve projection
    const projection = this.resolveProjection(queryDto.fields);

    // Pagination options
    const options = {
      page: queryDto.page || 1,
      pageSize: queryDto.pageSize || 10,
      sort: this.parseSort(queryDto.sort),
    };

    return paginate(this.userModel, filter, projection, options);
  }

  // Task 2: Build filter with query operators ($in, $nin, $regex, $exists)
  private buildFilter(queryDto: QueryUsersDto): any {
    const filter: any = {};

    // Include/exclude deleted users
    if (queryDto.includeDeleted !== 'true') {
      filter.isDeleted = false;
    }

    // Basic equality filters
    if (queryDto.name) {
      filter.name = queryDto.name;
    }
    if (queryDto.email) {
      filter.emailLower = queryDto.email.toLowerCase();
    }
    if (queryDto.age !== undefined) {
      filter.age = queryDto.age;
    }

    // $in operator
    if (queryDto.ageIn) {
      const values = queryDto.ageIn.split(',').map((v) => parseInt(v.trim()));
      if (values.some(isNaN)) {
        throw new BadRequestException('Invalid ageIn values');
      }
      filter.age = { $in: values };
    }

    // $nin operator
    if (queryDto.ageNin) {
      const values = queryDto.ageNin.split(',').map((v) => parseInt(v.trim()));
      if (values.some(isNaN)) {
        throw new BadRequestException('Invalid ageNin values');
      }
      filter.age = { ...filter.age, $nin: values };
    }

    // $regex operator
    if (queryDto.nameRegex) {
      try {
        filter.name = { $regex: new RegExp(queryDto.nameRegex) };
      } catch (error) {
        throw new BadRequestException('Invalid regex pattern');
      }
    }

    // $exists operator
    if (queryDto.hasPhone !== undefined) {
      const exists = queryDto.hasPhone === 'true';
      filter.phone = { $exists: exists };
    }

    return filter;
  }

  // Task 3: Resolve projection (basic|admin|custom)
  private resolveProjection(fieldsParam?: string): any {
    if (!fieldsParam) {
      return DEFAULT_HIDDEN_FIELDS;
    }

    if (fieldsParam === 'basic') {
      return BASIC_FIELDS;
    }

    if (fieldsParam === 'admin') {
      return ADMIN_FIELDS;
    }

    // Custom fields
    if (fieldsParam.startsWith('custom:')) {
      const requestedFields = fieldsParam
        .replace('custom:', '')
        .split(',')
        .map((f) => f.trim());

      // Validate against whitelist
      const invalidFields = requestedFields.filter(
        (f) => !FIELD_WHITELIST.includes(f),
      );
      if (invalidFields.length > 0) {
        throw new BadRequestException(
          `Invalid fields: ${invalidFields.join(', ')}`,
        );
      }

      const projection: any = {};
      requestedFields.forEach((field) => {
        projection[field] = 1;
      });
      return projection;
    }

    // Parse comma-separated fields
    const requestedFields = fieldsParam.split(',').map((f) => f.trim());

    // Validate against whitelist
    const invalidFields = requestedFields.filter(
      (f) => !FIELD_WHITELIST.includes(f),
    );
    if (invalidFields.length > 0) {
      throw new BadRequestException(
        `Invalid fields: ${invalidFields.join(', ')}`,
      );
    }

    const projection: any = {};
    requestedFields.forEach((field) => {
      projection[field] = 1;
    });
    return projection;
  }

  // Parse sort parameter
  private parseSort(sortParam?: string): any {
    if (!sortParam) {
      return { createdAt: -1 };
    }

    const sort: any = {};
    const fields = sortParam.split(',');

    fields.forEach((field) => {
      const trimmed = field.trim();
      if (trimmed.startsWith('-')) {
        sort[trimmed.substring(1)] = -1;
      } else {
        sort[trimmed] = 1;
      }
    });

    return sort;
  }

  // Find by ID
  async findOne(id: string): Promise<User> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }

    const user = await this.userModel
      .findOne({ _id: id, isDeleted: false })
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // Update User
  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }

    // If email is being updated, check for conflicts
    if (updateUserDto.email) {
      const emailLower = updateUserDto.email.toLowerCase();
      const existingUser = await this.userModel
        .findOne({
          emailLower,
          _id: { $ne: id },
        })
        .exec();

      if (existingUser) {
        throw new ConflictException('Email already exists');
      }
    }

    const user = await this.userModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: updateUserDto },
        { new: true },
      )
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // Task 5: Soft-Delete with Audit
  async softDelete(id: string, deleteDto: DeleteUserDto): Promise<User> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }

    const user = await this.userModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        {
          $set: {
            isDeleted: true,
            deletedAt: new Date(),
            deletedBy: deleteDto.deletedBy || 'system',
            deleteReason: deleteDto.deleteReason || '',
          },
        },
        { new: true },
      )
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // Task 5: Restore soft-deleted user
  async restore(id: string): Promise<User> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }

    const user = await this.userModel
      .findOneAndUpdate(
        { _id: id, isDeleted: true },
        {
          $set: {
            isDeleted: false,
            deletedAt: null,
            deletedBy: null,
            deleteReason: null,
          },
        },
        { new: true },
      )
      .exec();

    if (!user) {
      throw new NotFoundException('Deleted user not found');
    }

    return user;
  }

  // Hard delete (for testing purposes)
  async remove(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }

    const result = await this.userModel.deleteOne({ _id: id }).exec();

    if (result.deletedCount === 0) {
      throw new NotFoundException('User not found');
    }
  }

  // Task 7: Cursor Pagination
  async findWithCursor(cursorDto: CursorQueryDto): Promise<any> {
    const limit = Math.min(cursorDto.limit || 20, 100);
    const filter: any = { isDeleted: false };

    if (cursorDto.after) {
      if (!Types.ObjectId.isValid(cursorDto.after)) {
        throw new BadRequestException('Invalid cursor');
      }
      filter._id = { $gt: new Types.ObjectId(cursorDto.after) };
    }

    const items = await this.userModel
      .find(filter)
      .sort({ _id: 1 })
      .limit(limit + 1)
      .lean()
      .exec();

    const hasNextPage = items.length > limit;
    const resultItems = hasNextPage ? items.slice(0, limit) : items;
    const endCursor =
      resultItems.length > 0
        ? resultItems[resultItems.length - 1]._id.toString()
        : null;

    return {
      items: resultItems,
      pageInfo: {
        endCursor,
        hasNextPage,
      },
    };
  }

  // Task 8: Text Search with Score
  async searchWithScore(searchDto: SearchQueryDto): Promise<any> {
    const limit = Math.min(searchDto.limit || 20, 100);

    try {
      const results = await this.userModel
        .find(
          {
            $text: { $search: searchDto.q },
            isDeleted: false,
          },
          {
            score: { $meta: 'textScore' },
          },
        )
        .sort({ score: { $meta: 'textScore' } })
        .limit(limit)
        .lean()
        .exec();

      return results;
    } catch (error) {
      if (error.message?.includes('text index')) {
        throw new BadRequestException(
          'Text search requires text index. Run ensure-indexes script.',
        );
      }
      throw error;
    }
  }

  // Task 9: Bulk Upsert via bulkWrite
  async bulkUpsert(users: BulkUpsertUserDto[]): Promise<any> {
    if (!users || users.length === 0) {
      return {
        matched: 0,
        modified: 0,
        upserted: 0,
        errors: [],
      };
    }

    // Deduplicate input by emailLower
    const uniqueUsers = new Map<string, BulkUpsertUserDto>();
    users.forEach((user) => {
      const emailLower = user.email.toLowerCase();
      uniqueUsers.set(emailLower, user);
    });

    const operations = Array.from(uniqueUsers.entries()).map(
      ([emailLower, user]) => ({
        updateOne: {
          filter: { emailLower },
          update: {
            $set: {
              name: user.name,
              email: user.email,
              emailLower,
              ...(user.age !== undefined && { age: user.age }),
              ...(user.phone !== undefined && { phone: user.phone }),
            },
            $setOnInsert: {
              isDeleted: false,
              deletedAt: null,
              deletedBy: null,
              deleteReason: null,
            },
          },
          upsert: true,
        },
      }),
    );

    try {
      const result = await this.userModel.bulkWrite(operations);

      return {
        matched: result.matchedCount,
        modified: result.modifiedCount,
        upserted: result.upsertedCount,
        errors: [],
      };
    } catch (error) {
      return {
        matched: 0,
        modified: 0,
        upserted: 0,
        errors: [error.message],
      };
    }
  }

  // Task 10: Stats Aggregation with Facet
  async getStats(): Promise<any> {
    const result = await this.userModel
      .aggregate([
        // Match only non-deleted users
        { $match: { isDeleted: false } },
        // Facet for multiple aggregations
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  total: { $sum: 1 },
                  avgAge: { $avg: '$age' },
                  minAge: { $min: '$age' },
                  maxAge: { $max: '$age' },
                },
              },
            ],
            byAgeRange: [
              {
                $bucket: {
                  groupBy: '$age',
                  boundaries: [0, 18, 25, 35, 50, 120],
                  default: 'Others',
                  output: {
                    count: { $sum: 1 },
                  },
                },
              },
            ],
            byCreatedMonth: [
              {
                $group: {
                  _id: {
                    $dateToString: { format: '%Y-%m', date: '$createdAt' },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ])
      .exec();

    // Handle empty collection gracefully
    if (result.length === 0) {
      return {
        summary: [],
        byAgeRange: [],
        byCreatedMonth: [],
      };
    }

    return result[0];
  }
}
