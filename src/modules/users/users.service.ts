import { Injectable, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcrypt';

import { UserRole } from 'src/common/constants/roles';
import { InviteUserDto } from 'src/modules/users/dto/invite-user.dto';
import { UpdateUserRoleDto } from 'src/modules/users/dto/update-user-role.dto';
import { UserRepository } from 'src/modules/users/repositories/user.repository';

@Injectable()
export class UsersService {
  constructor(private readonly userRepository: UserRepository) {}

  /** Lists users in tenant. */
  async listUsers(tenantId: string) {
    return this.userRepository.listByTenant(tenantId);
  }

  /** Invites a user account. */
  async inviteUser(tenantId: string, dto: InviteUserDto) {
    const passwordHash = await bcrypt.hash(`invite-${Date.now()}`, 10);
    return this.userRepository.createAndSave({
      tenantId,
      email: dto.email,
      passwordHash,
      role: (dto.role as UserRole | undefined) ?? UserRole.MEMBER,
      isActive: true,
      isEmailVerified: false,
    });
  }

  /** Gets one user. */
  async getUser(id: string) {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  /** Updates role. */
  async updateRole(id: string, dto: UpdateUserRoleDto) {
    await this.userRepository.updateById(id, { role: dto.role as UserRole });
    return this.getUser(id);
  }

  /** Deletes user. */
  async deleteUser(id: string): Promise<void> {
    await this.userRepository.removeById(id);
  }
}
