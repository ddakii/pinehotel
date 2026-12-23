import { attachDatabasePool } from '@vercel/functions'
import { pool } from '../database.mjs'
import handle from '../handler.mjs'

attachDatabasePool(pool)
export default handle
