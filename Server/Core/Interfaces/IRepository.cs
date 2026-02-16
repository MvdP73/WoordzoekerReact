namespace Server.Core.Interfaces
{
    public interface IRepository<T> where T : class
    {
        Task InsertAsync(T entity);
    }
}
