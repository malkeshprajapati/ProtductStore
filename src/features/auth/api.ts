import { publicRequest } from '@/lib/api-client'
import { setSession } from '@/lib/session'

interface LoginResponse {
  accessToken: string
  refreshToken: string
  firstName: string
  lastName: string
  image: string
}

export async function login(username: string, password: string) {
  const { accessToken, refreshToken, firstName, lastName, image } =
    await publicRequest<LoginResponse>('login', { body: { username, password } })
  setSession({ accessToken, refreshToken, user: { firstName, lastName, image } })
}
