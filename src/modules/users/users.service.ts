import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ErrorCodes } from '../../common/constants/error-codes.js';
import { PaginationService } from '../../pagination/pagination.service.js';
import { HashService } from '../../security/hash.service.js';
import { Role, RoleDocument } from '../roles/schemas/role.schema.js';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    private paginationService: PaginationService,
    private hashService: HashService,
  ) { }

  async create(dto: CreateUserDto) {
    const existingUser = await this.userModel.findOne({
      email: dto.email.toLowerCase(),
    });
    if (existingUser) {
      throw new ConflictException({
        code: ErrorCodes.VALIDATION_ERROR,
        message: 'Email already exists',
      });
    }

    const hashedPassword = await this.hashService.hash(dto.password);

    // Convert role name to ObjectId if provided
    let roleId: Types.ObjectId | undefined;
    if (dto.role) {
      const roleDoc = await this.roleModel.findOne({
        name: dto.role.toUpperCase(),
      });
      if (!roleDoc) {
        throw new ConflictException({
          code: ErrorCodes.VALIDATION_ERROR,
          message: `Role '${dto.role}' not found`,
        });
      }
      roleId = roleDoc._id;
    }

    const createdUser = new this.userModel({
      ...dto,
      email: dto.email.toLowerCase(),
      password: hashedPassword,
      role: roleId,
      requiresPasswordChange: true, // Force new users (created by Admin) to change their password
    });

    const savedUser = await createdUser.save();
    const userObject = savedUser.toObject();
    const { password, ...result } = userObject; // exclude password from return
    return result;
  }

  async findAll(
    page: number,
    limit: number,
    search?: string,
    role?: string,
    status?: string,
    dateFrom?: string,
    dateTo?: string,
  ) {
    const filter: any = {};
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (role && role !== 'ALL') {
      // Look up the role by name to get its ObjectId
      const roleDoc = await this.roleModel.findOne({
        name: role.toUpperCase(),
      });
      if (roleDoc) {
        filter.role = roleDoc._id;
      } else {
        // If role not found, set filter to match nothing
        filter.role = new Types.ObjectId('000000000000000000000000');
      }
    }
    if (status && status !== 'ALL') {
      filter.isActive = status === 'ACTIVE';
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) {
        filter.createdAt.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = toDate;
      }
    }

    const query = this.userModel
      .find(filter)
      .populate('role')
      .select('-password')
      .sort({ createdAt: -1 });
    const countQuery = this.userModel.countDocuments(filter);

    return this.paginationService.paginate<UserDocument>(
      query,
      countQuery,
      page,
      limit,
    );
  }

  async findById(id: string) {
    const user = await this.userModel
      .findById(id)
      .populate('role')
      .select('-password');

    if (!user) {
      throw new NotFoundException({
        code: ErrorCodes.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    return user;
  }

  async findByEmail(email: string) {
    return this.userModel
      .findOne({ email: email.toLowerCase() })
      .populate('role');
  }

  async update(id: string, dto: UpdateUserDto) {
    const updateData: any = { ...dto };

    // Convert role name to ObjectId if provided
    if (dto.role) {
      const roleDoc = await this.roleModel.findOne({
        name: dto.role.toUpperCase(),
      });
      if (!roleDoc) {
        throw new ConflictException({
          code: ErrorCodes.VALIDATION_ERROR,
          message: `Role '${dto.role}' not found`,
        });
      }
      updateData.role = roleDoc._id;
      this.logger.log(`Converting role ${dto.role} to ObjectId`);
    }

    this.logger.log(
      `Updating user ${id} with data: ${JSON.stringify(updateData)}`,
    );

    const user = await this.userModel
      .findByIdAndUpdate(
        id,
        { $set: updateData },
        { new: true, runValidators: true },
      )
      .populate('role')
      .select('-password');

    if (!user) {
      throw new NotFoundException({
        code: ErrorCodes.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    this.logger.log(`User ${id} updated successfully`);

    return user;
  }

  async remove(id: string) {
    const user = await this.userModel.findByIdAndDelete(id);
    if (!user) {
      throw new NotFoundException({
        code: ErrorCodes.USER_NOT_FOUND,
        message: 'User not found',
      });
    }
    return { message: 'User deleted' };
  }
}
