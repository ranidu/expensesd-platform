
export type UserResponse = {
    id: string;
    first_name: string;
    last_name?: string;                                                                                                                                                                                                                                                                                                                                                                                                                               
    email: string;
    created_at: Date;
    updated_at: Date;
    token?: string;
};

export type LoginUser = Pick<UserResponse, 'id' | 'email' | 'first_name' | 'token'>;

export type UserCredentials = Pick<UserResponse, 'id' | 'email' | 'first_name'> & {
    password_hash: string;
};

export type LoginPayload = {
    email: string;
    password: string;
}