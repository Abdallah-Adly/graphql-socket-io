import { Model, QueryFilter, UpdateQuery, QueryOptions } from "mongoose";

export abstract class AbstractRepository<T> {
    constructor(protected readonly model: Model<any>) {}

    async create(data: any): Promise<any> {
        return this.model.create(data);
    }

    async update(filter: QueryFilter<T>, newData: UpdateQuery<T>, options: QueryOptions<T> = { new: true }) {
        return this.model.findOneAndUpdate(filter, newData, options);
    }

    async delete(filter: QueryFilter<T>) {
        return this.model.deleteOne(filter);
    }

    async getOne(filter: QueryFilter<T>) {
        return this.model.findOne(filter);
    }

    async getById(id: string) {
        return this.model.findById(id);
    }
}
