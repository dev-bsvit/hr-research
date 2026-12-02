import {sqliteTable,text,index} from 'drizzle-orm/sqlite-core';
export const responses=sqliteTable('responses',{id:text('id').primaryKey(),role:text('role').notNull(),created:text('created').notNull(),answers:text('answers').notNull()},t=>[index('responses_created_idx').on(t.created)]);
export const owner=sqliteTable('research_owner',{slot:text('slot').primaryKey(),userId:text('user_id').notNull()});
