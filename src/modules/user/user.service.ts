import { CacheService } from "../../config/redis";
import { CACHE_NAMESPACES, CACHE_TTL_SECONDS, buildVersionedCacheKey } from "../../utils/cache";
import { mapUser } from "./user.mappers";
import { UserRepository } from "./user.repository";
import type { UserDto } from "./user.types";

const USERS_CACHE_SUFFIX = "all";

export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly cacheService: CacheService
  ) {}

  async listUsers(): Promise<UserDto[]> {
    const cacheVersion = await this.cacheService.getNamespaceVersion(CACHE_NAMESPACES.usersList);
    const cacheKey = buildVersionedCacheKey(
      CACHE_NAMESPACES.usersList,
      cacheVersion,
      USERS_CACHE_SUFFIX
    );
    const cachedUsers = await this.cacheService.get<UserDto[]>(cacheKey);

    if (cachedUsers) {
      return cachedUsers;
    }

    const users = (await this.userRepository.findAll()).map(mapUser);
    await this.cacheService.set(cacheKey, users, CACHE_TTL_SECONDS);

    return users;
  }
}
