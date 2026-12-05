function publicUser(user) {
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    id_num: user.id_num,
    email: user.email,
    role: user.role,
    status: user.status,
    birthday: user.birthday,
    created_at: user.created_at,
  };
}

module.exports = { publicUser };
