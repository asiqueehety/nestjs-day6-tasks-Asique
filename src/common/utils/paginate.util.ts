import { Model, FilterQuery, ProjectionType } from 'mongoose';

export interface PaginationOptions {
  page?: number;
  pageSize?: number;
  sort?: any;
}

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

/**
 * Generic pagination utility for MongoDB models (Task 4)
 * @param model - Mongoose model
 * @param filter - MongoDB filter query
 * @param projection - Fields to include/exclude
 * @param options - Pagination options (page, pageSize, sort)
 * @returns Paginated result with items and meta
 */
export async function paginate<T>(
  model: Model<T>,
  filter: FilterQuery<T>,
  projection: ProjectionType<T> | null = null,
  options: PaginationOptions = {},
): Promise<PaginatedResult<T>> {
  const page = Math.max(1, options.page || 1);
  const pageSize = Math.max(1, Math.min(100, options.pageSize || 10));
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    model
      .find(filter, projection)
      .sort(options.sort || { createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean()
      .exec(),
    model.countDocuments(filter).exec(),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return {
    items: items as T[],
    meta: {
      total,
      page,
      pageSize,
      totalPages,
    },
  };
}
