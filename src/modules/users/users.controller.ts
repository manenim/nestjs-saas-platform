import { Body, Controller, Delete, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { InviteUserDto } from 'src/modules/users/dto/invite-user.dto';
import { UpdateUserRoleDto } from 'src/modules/users/dto/update-user-role.dto';
import { UsersService } from 'src/modules/users/users.service';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List users in tenant' })
  list(@Headers('x-tenant-id') tenantId: string) {
    return this.usersService.listUsers(tenantId);
  }

  @Post('invite')
  @ApiOperation({ summary: 'Invite user to tenant' })
  invite(@Headers('x-tenant-id') tenantId: string, @Body() dto: InviteUserDto) {
    return this.usersService.inviteUser(tenantId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by id' })
  get(@Param('id') id: string) {
    return this.usersService.getUser(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Patch user' })
  patch(@Param('id') id: string) {
    return this.usersService.getUser(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete user' })
  remove(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }

  @Patch(':id/role')
  @ApiOperation({ summary: 'Update user role' })
  updateRole(@Param('id') id: string, @Body() dto: UpdateUserRoleDto) {
    return this.usersService.updateRole(id, dto);
  }
}
